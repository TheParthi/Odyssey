class Solution {
    public int[] solve(String s, int[][] queries) {
        int n = s.length();
        int[][] pre = new int[n + 1][26];
        for (int i = 0; i < n; i++) {
            pre[i + 1] = pre[i].clone();
            pre[i + 1][s.charAt(i) - 'a']++;
        }
        int[] answer = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int l = queries[q][0], r = queries[q][1];
            long count = 0;
            for (int c = 0; c < 26; c++) { long k = pre[r + 1][c] - pre[l][c]; count += k * (k + 1) / 2; }
            answer[q] = (int) count;
        }
        return answer;
    }
}
