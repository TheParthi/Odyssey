import java.util.*;

class Solution {
    public String solve(int size, Op[] ops) {
        TreeMap<Integer, Integer> used = new TreeMap<>();
        List<String> lines = new ArrayList<>();
        for (Op o : ops) {
            if (o.kind.equals("free")) { lines.add(used.remove(o.n) != null ? "ok" : "invalid"); continue; }
            int at = 0, found = -1;
            for (Map.Entry<Integer, Integer> e : used.entrySet()) {
                if (e.getKey() - at >= o.n) break;
                at = e.getKey() + e.getValue();
            }
            if (size - at >= o.n) found = at;
            if (found == -1) lines.add("null");
            else { used.put(found, o.n); lines.add(String.valueOf(found)); }
        }
        return String.join("\n", lines);
    }
}
