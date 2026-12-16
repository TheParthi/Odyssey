import java.util.*;

class Solution {
    public int[] solve(int[][] arrays) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int[] row : arrays) for (int x : row) seen.merge(x, 1, Integer::sum);
        List<Integer> result = new ArrayList<>();
        for (int x : arrays[0]) if (seen.get(x) == arrays.length) result.add(x);
        int[] out = new int[result.size()];
        for (int i = 0; i < out.length; i++) out[i] = result.get(i);
        return out;
    }
}
