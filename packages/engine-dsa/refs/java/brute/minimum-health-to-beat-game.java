class Solution {
    public int solve(int[] damage, int armor) {
        long best = Long.MAX_VALUE;
        for (int use = 0; use < damage.length; use++) {
            long lost = 0;
            for (int i = 0; i < damage.length; i++) lost += i == use ? Math.max(0, damage[i] - armor) : damage[i];
            best = Math.min(best, lost);
        }
        return (int) (best + 1);
    }
}
