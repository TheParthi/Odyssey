import java.util.*;

class Solution {
    public Result solve(int arity, int[][] groups) {
        List<Integer> held = new ArrayList<>();
        List<Integer> counts = new ArrayList<>();
        for (int c = 0; c < groups.length; c++) {
            List<Integer> next = new ArrayList<>();
            for (int k = 0; k < held.size(); k++) next.add(held.get(k));
            for (int k = 0; k < groups[c].length; k++) next.add(groups[c][k]);
            held = next;
            counts.add(held.size());
            if (held.size() >= arity) {
                int sum = 0;
                for (int k = 0; k < arity; k++) sum += held.get(k);
                int[] cs = new int[counts.size()];
                for (int i = 0; i < cs.length; i++) cs[i] = counts.get(i);
                return new Result(cs, sum);
            }
        }
        return null;
    }
}
