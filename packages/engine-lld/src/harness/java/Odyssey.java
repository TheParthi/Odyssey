/**
 * Refusing a script (provided; you do not edit it). Call `Odyssey.refuse("…")`, or throw any
 * exception yourself (for example `throw new IllegalArgumentException("…")`): the scenario is then
 * reported as refused with that message. Only an exception you throw counts; in this Java a crash
 * such as a null dereference stops the program instead.
 */
public final class Odyssey {
  private Odyssey() {}

  public static RuntimeException refuse(String message) {
    throw new IllegalArgumentException(message);
  }
}
