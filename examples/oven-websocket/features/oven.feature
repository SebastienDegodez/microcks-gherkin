@api({"name":"oven","version":"1.0.0"})
Feature: Tell customers when a batch is out of the oven
  Microcks sends each example as an event over WebSocket.

  @send(announceBatch)
  @message({"payload":{"pastry":"<pastry>","count":"<count:int>"}})
  Scenario Outline: The oven announces a batch
    When a batch of <count> <pastry> leaves the oven
    Then the customers waiting for it are told

    @example(batch)
    Examples:
      | pastry    | count |
      | Croissant | 24    |
      | Eclair    | 12    |
