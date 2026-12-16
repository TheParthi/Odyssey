class Solution {
    public int solve(int n) {
        int seen = 0;
        int k = 0;
        while (seen < n) {
            k++;
            if (!String.valueOf(k).contains("9")) seen++;
        }
        return k;
    }
}
