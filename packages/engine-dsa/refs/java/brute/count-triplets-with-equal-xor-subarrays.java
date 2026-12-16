class Solution {
    public int solve(int[] arr) {
        int n = arr.length, count = 0;
        for (int i = 0; i < n; i++) {
            int a = 0;
            for (int j = i + 1; j < n; j++) {
                a ^= arr[j - 1];
                int b = 0;
                for (int k = j; k < n; k++) { b ^= arr[k]; if (a == b) count++; }
            }
        }
        return count;
    }
}
