import java.util.*;

class Solution {
    public String[] solve(Op[] ops) {
        Map<String, List<Object[]>> map = new HashMap<>();
        List<String> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("set")) {
                map.computeIfAbsent(o.a1, k -> new ArrayList<>()).add(new Object[] { o.a3, o.a2 });
            } else {
                List<Object[]> list = map.getOrDefault(o.a1, new ArrayList<>());
                int lo = 0, hi = list.size() - 1;
                String ans = "";
                while (lo <= hi) {
                    int mid = (lo + hi) >> 1;
                    if ((Integer) list.get(mid)[0] <= o.a3) { ans = (String) list.get(mid)[1]; lo = mid + 1; } else hi = mid - 1;
                }
                out.add(ans);
            }
        }
        return out.toArray(new String[0]);
    }
}
