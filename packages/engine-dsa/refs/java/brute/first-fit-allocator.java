import java.util.*;

class Solution {
    public String solve(int size, Op[] ops) {
        int[] mem = new int[size];
        Arrays.fill(mem, -1);
        List<String> out = new ArrayList<>();
        for (Op o : ops) {
            int n = o.n;
            if (o.kind.equals("alloc")) {
                int run = 0, at = -1;
                for (int i = 0; i < size; i++) {
                    run = mem[i] == -1 ? run + 1 : 0;
                    if (run == n) { at = i - n + 1; break; }
                }
                if (at == -1) { out.add("null"); continue; }
                for (int i = at; i < at + n; i++) mem[i] = at;
                out.add(String.valueOf(at));
                continue;
            }
            if (n < 0 || n >= size || mem[n] != n) { out.add("invalid"); continue; }
            for (int i = n; i < size && mem[i] == n; i++) mem[i] = -1;
            out.add("ok");
        }
        return String.join("\n", out);
    }
}
