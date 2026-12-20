Feature: Use the commands
  A tester who forgets what a command needs is told so, with the usage.

  Scenario Outline: S1 A command without what it needs shows the usage
    When the tester runs "<command line>"
    Then the tool says "<complaint>"
    And the tool says "Usage: microcks-gherkin <command>"
    And the tool ends with exit code 2

    Examples:
      | command line | complaint                         |
      |              | A command is missing.             |
      | lint         | lint needs a features folder.     |
      | generate     | generate needs a features folder. |
