class Solution {
    public int[] solve(int a, int b, int[][] queries) {
        int[] answers = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int low = queries[q][0], high = queries[q][1];
            int found = -1;
            for (int d = Math.min(high, Math.min(a, b)); d >= low; d--) {
                if (a % d == 0 && b % d == 0) {
                    found = d;
                    break;
                }
            }
            answers[q] = found;
        }
        return answers;
    }
}
