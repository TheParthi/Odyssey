import java.util.ArrayList;
import java.util.List;

/**
 * Odyssey's hidden scenario harness: reads the script (JSON) from standard input, calls your
 * Simulation.simulate, and prints each output line marked, so your own printing never mixes with
 * what is judged.
 */
public final class Main {
  public static void main(String[] args) throws Exception {
    // The script comes as the first argument when given (the browser's TeaVM has no System.in), else on standard input.
    String text;
    if (args.length > 0) text = args[0];
    else {
      byte[] buf = new byte[8192];
      int n;
      java.io.ByteArrayOutputStream bytes = new java.io.ByteArrayOutputStream();
      while ((n = System.in.read(buf)) > 0) bytes.write(buf, 0, n);
      text = new String(bytes.toByteArray(), "UTF-8");
    }
    Object script = Json.parse(text);
    if (!(script instanceof List)) throw new IllegalStateException("The script must be a JSON array");
    List<Op> ops = new ArrayList<>();
    for (Object o : (List<?>) script) ops.add(new Op(o));
    List<String> out;
    try {
      out = Simulation.simulate(ops);
    } catch (RuntimeException e) {
      System.out.println("@@odyssey:refused " + Json.quote(e.getMessage() == null ? e.getClass().getName() : e.getMessage()));
      System.out.flush();
      return;
    }
    StringBuilder b = new StringBuilder();
    if (out != null) for (String line : out) b.append("@@odyssey:out ").append(Json.quote(String.valueOf(line))).append('\n');
    b.append("@@odyssey:end\n");
    System.out.print(b);
    System.out.flush();
  }
}
