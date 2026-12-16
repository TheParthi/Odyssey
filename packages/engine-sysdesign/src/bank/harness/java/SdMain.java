/**
 * Odyssey's hidden harness for System Design problems: reads the input (JSON) from standard
 * input, calls your Solution.solve, and prints the output marked, so your own printing never
 * mixes with what is judged.
 */
public final class SdMain {
  public static void main(String[] args) throws Exception {
    // The input comes as the first argument when given (the browser's TeaVM has no System.in), else on standard input.
    String text;
    if (args.length > 0) text = args[0];
    else {
      java.io.ByteArrayOutputStream bytes = new java.io.ByteArrayOutputStream();
      byte[] buf = new byte[8192];
      int n;
      while ((n = System.in.read(buf)) > 0) bytes.write(buf, 0, n);
      text = new String(bytes.toByteArray(), "UTF-8");
    }
    Object input = Json.parse(text);
    String out;
    try {
      out = Json.write(Solution.solve(input));
    } catch (RuntimeException e) {
      System.out.println("@@odyssey:refused " + Json.quote(e.getMessage() == null ? e.getClass().getName() : e.getMessage()));
      System.out.flush();
      return;
    }
    System.out.print("@@odyssey:out " + out + "\n@@odyssey:end\n");
    System.out.flush();
  }
}
