import { EmptyState, Tab, Tabs } from 'orca'

export default function Panel() {
  return (
    <Tabs label="Sections" defaultValue="request">
      <Tab value="request" label="Request">
        <EmptyState title="No request yet" />
      </Tab>
      <Tab value="collections" label="Collections">
        <EmptyState title="No collections yet" />
      </Tab>
      <Tab value="history" label="History">
        <EmptyState title="No history yet" />
      </Tab>
      <Tab value="env" label="Env">
        <EmptyState title="No environments yet" />
      </Tab>
    </Tabs>
  )
}
