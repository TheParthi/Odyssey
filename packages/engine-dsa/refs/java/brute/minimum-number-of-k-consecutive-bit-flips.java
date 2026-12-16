class Solution {
    public int solve(int[] nums, int k) {
        int[] a = nums.clone();
        int flips = 0;
        for (int i = 0; i < a.length; i++) {
            if (a[i] == 0) {
                if (i + k > a.length) return -1;
                for (int j = i; j < i + k; j++) a[j] = 1 - a[j];
                flips++;
            }
        }
        return flips;
    }
}
