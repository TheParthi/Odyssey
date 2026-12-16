import java.util.*;

class Solution {
    public int[][] solve(int[] nums, int target) {
        int[] a = nums.clone();
        Arrays.sort(a);
        List<int[]> out = new ArrayList<>();
        int n = a.length;
        for (int i = 0; i < n - 3; i++) {
            if (i > 0 && a[i] == a[i - 1]) continue;
            for (int j = i + 1; j < n - 2; j++) {
                if (j > i + 1 && a[j] == a[j - 1]) continue;
                int lo = j + 1, hi = n - 1;
                while (lo < hi) {
                    long sum = (long) a[i] + a[j] + a[lo] + a[hi];
                    if (sum < target) lo++;
                    else if (sum > target) hi--;
                    else {
                        out.add(new int[]{a[i], a[j], a[lo], a[hi]});
                        lo++;
                        hi--;
                        while (lo < hi && a[lo] == a[lo - 1]) lo++;
                    }
                }
            }
        }
        return out.toArray(new int[0][]);
    }
}
