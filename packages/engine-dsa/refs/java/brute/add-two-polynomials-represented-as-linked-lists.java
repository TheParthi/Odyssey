import java.util.*;

class Solution {
    public int[][] solve(int[][] terms1, int[][] terms2) {
        Map<Integer, Long> sum = new HashMap<>();
        for (int[] t : terms1) sum.merge(t[1], (long) t[0], Long::sum);
        for (int[] t : terms2) sum.merge(t[1], (long) t[0], Long::sum);
        List<Integer> powers = new ArrayList<>(sum.keySet());
        powers.sort(Comparator.reverseOrder());
        List<int[]> out = new ArrayList<>();
        for (int p : powers) {
            if (sum.get(p) != 0) out.add(new int[] { sum.get(p).intValue(), p });
        }
        return out.toArray(new int[0][]);
    }
}
