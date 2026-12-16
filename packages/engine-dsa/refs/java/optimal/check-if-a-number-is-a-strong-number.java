class Solution {
    public String solve(int n) {
        int[] table = new int[10];
        table[0] = 1;
        for (int m = 1; m <= 9; m++) table[m] = table[m - 1] * m;
        long sum = 0;
        for (int rest = n; rest > 0; rest /= 10) sum += table[rest % 10];
        return sum == n ? "Yes" : "No";
    }
}
