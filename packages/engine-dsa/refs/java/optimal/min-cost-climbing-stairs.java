class Solution {
    public int solve(int[] cost) {
        int back2 = 0, back1 = 0;
        for (int i = 2; i <= cost.length; i++) {
            int here = Math.min(back1 + cost[i - 1], back2 + cost[i - 2]);
            back2 = back1;
            back1 = here;
        }
        return back1;
    }
}
