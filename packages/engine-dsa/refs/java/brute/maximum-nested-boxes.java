class Solution {
    int[][] b;
    int longest(int i) {
        int best = 1;
        for (int j = 0; j < b.length; j++) if (b[j][0] > b[i][0] && b[j][1] > b[i][1]) best = Math.max(best, 1 + longest(j));
        return best;
    }
    public int solve(int[][] boxes) {
        b = boxes; int answer = 0;
        for (int i = 0; i < boxes.length; i++) answer = Math.max(answer, longest(i));
        return answer;
    }
}
