import java.util.*;

class Solution {
    public String solve(Op[] ops) {
        List<String> out = new ArrayList<>();
        for (Op o : ops) {
            long a = o.a, b = o.b;
            String op = o.op;
            if (!"+-*/%".contains(op)) { out.add("error: unknown operator " + op); continue; }
            if ((op.equals("/") || op.equals("%")) && b == 0) { out.add("error: division by zero"); continue; }
            long value = op.equals("+") ? a + b : op.equals("-") ? a - b : op.equals("*") ? a * b : op.equals("/") ? a / b : a % b;
            if (Math.abs(value) > 1000000000L) { out.add("error: result out of range"); continue; }
            out.add(String.valueOf(value));
        }
        return String.join("\n", out);
    }
}
