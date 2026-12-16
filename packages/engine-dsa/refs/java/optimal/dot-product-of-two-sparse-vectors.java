import java.util.*;

class SparseVector {
    final List<int[]> pairs = new ArrayList<>();

    SparseVector(int[] nums) {
        for (int i = 0; i < nums.length; i++) if (nums[i] != 0) pairs.add(new int[] { i, nums[i] });
    }

    int dotProduct(SparseVector vec) {
        List<int[]> p = pairs, q = vec.pairs;
        int i = 0, j = 0, sum = 0;
        while (i < p.size() && j < q.size()) {
            int a = p.get(i)[0], b = q.get(j)[0];
            if (a == b) {
                sum += p.get(i)[1] * q.get(j)[1];
                i++;
                j++;
            } else if (a < b) {
                i++;
            } else {
                j++;
            }
        }
        return sum;
    }
}

class Solution {
    public int solve(int[] nums1, int[] nums2) {
        return new SparseVector(nums1).dotProduct(new SparseVector(nums2));
    }
}
