import { toolGroups, toolPath, tools, type Tool } from '../catalog'

export function Home({ onOpen }: { onOpen: (tool: Tool) => void }) {
  return (
    <div>
      <p className="max-w-3xl text-pretty text-muted">
        Every utility runs in this browser tab. JSON, JSON web tokens, SQL, regex, UUIDs, QR codes, passwords, image
        crop, and photos stay on your device.
      </p>
      <p className="mt-3 max-w-3xl text-pretty text-sm text-muted">
        Search terms people use for these tools include json formatter, json beautifier, json validator, json diff, json
        to excel, text formatter, text diff, regex tester, sql formatter, jwt decoder, uuid generator, password strength
        checker, qr code generator, image crop, crop image, rotate image, compress image, and online stopwatch.
      </p>
      <div className="mt-8 grid gap-6">
        {toolGroups.map((group) => (
          <section key={group} aria-labelledby={`home-${group}`}>
            <h2 id={`home-${group}`} className="mb-3 text-sm font-bold tracking-wide text-muted uppercase">
              {group}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {tools
                .filter((tool) => tool.group === group)
                .map((tool) => (
                  <li key={tool.id}>
                    <a
                      href={toolPath(tool)}
                      className="flex h-full flex-col rounded-xl border border-line bg-panel px-4 py-3 text-ink outline-none hover:border-accent/45 hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      onClick={(event) => {
                        event.preventDefault()
                        onOpen(tool)
                      }}
                    >
                      <span className="font-semibold">{tool.name}</span>
                      <span className="mt-1 text-sm text-muted">{tool.description}</span>
                    </a>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
