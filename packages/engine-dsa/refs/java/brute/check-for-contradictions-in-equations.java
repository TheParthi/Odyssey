import java.util.*;

class Solution {
    public boolean solve(String[][] equations, double[] values) {
        Map<String, List<Object[]>> adj = new HashMap<>();
        for (int i = 0; i < equations.length; i++) {
            String a = equations[i][0], b = equations[i][1];
            double found = -1;
            Deque<Object[]> stack = new ArrayDeque<>();
            stack.push(new Object[]{a, 1.0});
            Set<String> seen = new HashSet<>();
            seen.add(a);
            while (!stack.isEmpty()) {
                Object[] top = stack.pop();
                String node = (String) top[0];
                double w = (Double) top[1];
                if (node.equals(b)) {
                    found = w;
                    break;
                }
                for (Object[] e : adj.getOrDefault(node, Collections.emptyList())) {
                    String nxt = (String) e[0];
                    if (seen.add(nxt)) stack.push(new Object[]{nxt, w * (Double) e[1]});
                }
            }
            if (found != -1 && Math.abs(found - values[i]) >= 1e-5) return true;
            adj.computeIfAbsent(a, x -> new ArrayList<>()).add(new Object[]{b, values[i]});
            adj.computeIfAbsent(b, x -> new ArrayList<>()).add(new Object[]{a, 1 / values[i]});
        }
        return false;
    }
}
