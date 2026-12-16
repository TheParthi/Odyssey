import java.util.*;

class Solution {
    Map<Integer, Deque<Integer>> out = new HashMap<>();
    List<int[]> route = new ArrayList<>();
    public int[][] solve(int[][] pairs) {
        Map<Integer, List<Integer>> tmp = new HashMap<>();
        Map<Integer, Integer> bal = new HashMap<>();
        for (int[] p : pairs) {
            tmp.computeIfAbsent(p[0], x -> new ArrayList<>()).add(p[1]);
            bal.merge(p[0], 1, Integer::sum);
            bal.merge(p[1], -1, Integer::sum);
        }
        int start = Integer.MAX_VALUE;
        for (Map.Entry<Integer, List<Integer>> e : tmp.entrySet()) {
            List<Integer> l = e.getValue();
            Collections.sort(l);
            out.put(e.getKey(), new ArrayDeque<>(l));
            start = Math.min(start, e.getKey());
        }
        for (Map.Entry<Integer, Integer> e : bal.entrySet()) if (e.getValue() == 1) start = e.getKey();
        visit(start);
        Collections.reverse(route);
        return route.toArray(new int[0][]);
    }
    void visit(int node) {
        Deque<Integer> next = out.get(node);
        while (next != null && !next.isEmpty()) {
            int to = next.pollFirst();
            visit(to);
            route.add(new int[] { node, to });
        }
    }
}
