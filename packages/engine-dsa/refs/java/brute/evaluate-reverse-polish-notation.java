import java.util.*;

class Solution {
    public int solve(String[] tokens) {
        List<String> t = new ArrayList<>(Arrays.asList(tokens));
        while (t.size() > 1) {
            int k = 0;
            while (!isOp(t.get(k))) k++;
            int a = Integer.parseInt(t.get(k - 2));
            int b = Integer.parseInt(t.get(k - 1));
            String op = t.get(k);
            int v;
            if (op.equals("+")) v = a + b;
            else if (op.equals("-")) v = a - b;
            else if (op.equals("*")) v = a * b;
            else v = a / b;
            t.subList(k - 2, k + 1).clear();
            t.add(k - 2, String.valueOf(v));
        }
        return Integer.parseInt(t.get(0));
    }

    private boolean isOp(String s) {
        return s.equals("+") || s.equals("-") || s.equals("*") || s.equals("/");
    }
}
