import java.util.*;

class Solution {
    public Result solve(int arity, int[][] groups) {
        List<Integer> held = new ArrayList<>();
        List<Integer> counts = new ArrayList<>();
        for (int[] g : groups) {
            for (int x : g) held.add(x);
            counts.add(held.size());
            if (held.size() >= arity) {
                int sum = 0;
                for (int x : held) sum += x;
                int[] c = new int[counts.size()];
                for (int i = 0; i < c.length; i++) c[i] = counts.get(i);
                return new Result(c, sum);
            }
        }
        return null;
    }
}
