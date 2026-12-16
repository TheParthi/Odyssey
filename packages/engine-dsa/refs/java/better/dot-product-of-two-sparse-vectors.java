import java.util.*;

class SparseVectorBetter {
    final Map<Integer, Integer> map = new HashMap<>();

    SparseVectorBetter(int[] nums) {
        for (int i = 0; i < nums.length; i++) if (nums[i] != 0) map.put(i, nums[i]);
    }

    int dotProduct(SparseVectorBetter vec) {
        Map<Integer, Integer> small = map, large = vec.map;
        if (small.size() > large.size()) {
            Map<Integer, Integer> t = small;
            small = large;
            large = t;
        }
        int sum = 0;
        for (Map.Entry<Integer, Integer> e : small.entrySet()) {
            Integer y = large.get(e.getKey());
            if (y != null) sum += e.getValue() * y;
        }
        return sum;
    }
}

class Solution {
    public int solve(int[] nums1, int[] nums2) {
        return new SparseVectorBetter(nums1).dotProduct(new SparseVectorBetter(nums2));
    }
}
