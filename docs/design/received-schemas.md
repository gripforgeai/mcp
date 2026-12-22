# Publishing a tool again from a received JSON Schema

[Version française](received-schemas.fr.md)

The local package does not declare the tools that GripForge hosts: it reads their list and publishes it
again. Their schemas are then JSON received at run time, while the guides of the official TypeScript SDK
declare a tool with a Zod schema written in the code. Can the SDK do it?

**Yes, in two ways.** Tried on 2026-12-22 with `@modelcontextprotocol/server` and
`@modelcontextprotocol/client` 2.6.0, with clients of the revisions 2025-11-25 and 2026-07-28. The trial is a
test: [test/protocol](../../test/protocol/README.md) runs the code below at every change.

## 1. The low-level server

`Server` leaves `tools/list` and `tools/call` to us. The list is plain data, sent as it came.

```js
function lowLevelRelay(tools, upstream) {
  const server = new Server({ name: 'relay', version: '1.0.0' }, { capabilities: { tools: {} } })
  server.setRequestHandler('tools/list', () => ({ tools }))
  server.setRequestHandler('tools/call', ({ params }) =>
    upstream.callTool({ name: params.name, arguments: params.arguments })
  )
  return server
}
```

## 2. The wrapper

`fromJsonSchema`, exported by the SDK, wraps a JSON Schema as a Standard Schema, which `registerTool`
accepts. There is no wrapper to write.

```js
function wrappingRelay(tools, upstream) {
  const server = new McpServer({ name: 'relay', version: '1.0.0' })
  for (const { name, inputSchema, outputSchema, ...rest } of tools) {
    const schemas = {
      inputSchema: fromJsonSchema(inputSchema),
      outputSchema: fromJsonSchema(outputSchema)
    }
    server.registerTool(name, { ...rest, ...schemas }, (input) =>
      upstream.callTool({ name, arguments: input })
    )
  }
  return server
}
```

## What differs

| Case                                          | Low-level server                    | Wrapper                                              |
| --------------------------------------------- | ----------------------------------- | ---------------------------------------------------- |
| List and schemas seen by the client           | same as received                    | same as received                                     |
| Result of a valid call                        | same as received                    | same as received                                     |
| Wrong arguments                               | answered by the hosted server       | stopped by the SDK, with a plain text                |
| Error form of the contract on wrong arguments | kept: `validation.failed`, `fields` | lost                                                 |
| A schema that the SDK cannot compile          | goes through                        | registering fails, and no tool of the list is served |

## Choice

**The local package uses the low-level server**, in [packages/mcp](../../packages/mcp/src/proxy/README.md). It
owns no hosted tool, so it should not judge their arguments: the server that owns the tool does, once, and its
answer says how to fix the call. A schema written for a newer validator must not take the other tools down
either.

The same reasoning applies to any server that must answer wrong arguments in the error form of the contract:
`McpServer` validates before our code runs, and words the error itself.

## To know

- The types of the SDK mark `Server` as deprecated in favour of `McpServer`, to be used "for advanced use cases" only.
  Its [guide](https://ts.sdk.modelcontextprotocol.io/v2/advanced/low-level-server.html) gives this one as an
  example: a gateway, or tools that come from elsewhere. The same object is also `mcpServer.server`.
- With the low-level server, nothing validates the arguments of a tool that the package runs itself. Its own
  tools must be validated by our code, against their schema of the contract.
- A client of the SDK drops the keys of a tool that it does not know. A new key of the protocol only goes
  through once the SDK is updated.
- That client also checks each `structuredContent` against the `outputSchema`, once it holds the list. A
  hosted answer that breaks its own schema makes the relayed call fail. The local package reads the list with
  `cacheMode: 'bypass'`, which leaves this check to the client of the agent.
