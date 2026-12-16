import java.util.*;

class Solution {
    public String solve(Op[] ops) {
        List<String> lines = new ArrayList<>();
        for (Op o : ops) lines.add(one(o));
        return String.join("\n", lines);
    }
    String one(Op o) {
        long a = o.a, b = o.b, v;
        switch (o.op) {
            case "+": v = a + b; break;
            case "-": v = a - b; break;
            case "*": v = a * b; break;
            case "/": if (b == 0) return "error: division by zero"; v = a / b; break;
            case "%": if (b == 0) return "error: division by zero"; v = a % b; break;
            default: return "error: unknown operator " + o.op;
        }
        return Math.abs(v) > 1_000_000_000L ? "error: result out of range" : String.valueOf(v);
    }
}
