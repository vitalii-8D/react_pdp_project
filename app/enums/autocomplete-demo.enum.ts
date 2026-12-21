// Query params understood by the demo search endpoint.
export enum AutocompleteSearchParam {
  Query = 'q',
  Delay = 'delay',
  Fail = 'fail',
}

// Lifecycle of one request in the demo's log.
export enum RequestOutcome {
  Pending = 'pending',
  Delivered = 'delivered',
  Cancelled = 'cancelled',
  Failed = 'failed',
}
