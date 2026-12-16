import java.util.*;

class Solution {
    public int[][] solve(int[] nums) {
        List<List<Integer>> out = new ArrayList<>();
        out.add(new ArrayList<>());
        for (int v : nums) {
            List<List<Integer>> grown = new ArrayList<>();
            for (List<Integer> s : out) {
                List<Integer> t = new ArrayList<>(s);
                t.add(v);
                grown.add(t);
            }
            out.addAll(grown);
        }
        int[][] res = new int[out.size()][];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i).stream().mapToInt(Integer::intValue).toArray();
        return res;
    }
}
