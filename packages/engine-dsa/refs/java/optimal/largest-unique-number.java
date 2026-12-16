class Solution {
    public int solve(int[] nums) {
        int top = 0;
        for (int x : nums) top = Math.max(top, x);
        int[] cnt = new int[top + 1];
        for (int x : nums) cnt[x]++;
        for (int v = top; v >= 0; v--) if (cnt[v] == 1) return v;
        return -1;
    }
}
