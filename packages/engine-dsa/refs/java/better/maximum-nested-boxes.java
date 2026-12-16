class Solution {
    int[][] b; int[] memo;
    int longest(int i) {
        if (memo[i] != 0) return memo[i];
        int best = 1;
        for (int j = 0; j < b.length; j++) if (b[j][0] > b[i][0] && b[j][1] > b[i][1]) best = Math.max(best, 1 + longest(j));
        return memo[i] = best;
    }
    public int solve(int[][] boxes) {
        b = boxes; memo = new int[boxes.length]; int answer = 0;
        for (int i = 0; i < boxes.length; i++) answer = Math.max(answer, longest(i));
        return answer;
    }
}
