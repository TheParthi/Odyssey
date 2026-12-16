import java.util.*;

class Solution {
    private int k;
    private Map<List<Long>, Integer> memo = new HashMap<>();

    public int solve(int[] nums, int k) {
        this.k = k;
        List<Long> arr = new ArrayList<>();
        for (int x : nums) arr.add((long) x);
        return shrink(arr);
    }

    private int shrink(List<Long> arr) {
        Integer got = memo.get(arr);
        if (got != null) return got;
        int best = arr.size();
        for (int i = 0; i + 1 < arr.size(); i++) {
            long p = arr.get(i) * arr.get(i + 1);
            if (p <= k) {
                List<Long> next = new ArrayList<>(arr.subList(0, i));
                next.add(p);
                next.addAll(arr.subList(i + 2, arr.size()));
                best = Math.min(best, shrink(next));
            }
        }
        memo.put(arr, best);
        return best;
    }
}
