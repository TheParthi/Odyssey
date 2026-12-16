import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        Map<Integer, Integer> count = new HashMap<>();
        for (int x : nums) count.merge(x, 1, Integer::sum);
        List<List<Integer>> buckets = new ArrayList<>();
        for (int i = 0; i <= nums.length; i++) buckets.add(new ArrayList<>());
        for (Map.Entry<Integer, Integer> e : count.entrySet()) buckets.get(e.getValue()).add(e.getKey());
        List<Integer> res = new ArrayList<>();
        for (int c = nums.length; c > 0 && res.size() < k; c--) res.addAll(buckets.get(c));
        res.sort((p, q) -> !count.get(p).equals(count.get(q)) ? count.get(q) - count.get(p) : Integer.compare(p, q));
        return res.stream().mapToInt(Integer::intValue).toArray();
    }
}
