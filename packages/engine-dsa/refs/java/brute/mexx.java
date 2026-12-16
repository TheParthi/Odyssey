class Solution {
    int n; int[] a;
    int best(int i) {
        if (i == n) return 0;
        int top = 0, mex = 0;
        boolean[] seen = new boolean[n + 2];
        for (int j = i; j < n; j++) {
            if (a[j] < n + 2) seen[a[j]] = true;
            while (seen[mex]) mex++;
            top = Math.max(top, mex + best(j + 1));
        }
        return top;
    }
    public int solve(int[] nums) { a = nums; n = nums.length; return best(0); }
}
