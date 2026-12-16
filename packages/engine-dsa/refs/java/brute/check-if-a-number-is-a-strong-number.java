class Solution {
    public String solve(int n) {
        long sum = 0;
        int rest = n;
        while (rest > 0) {
            int digit = rest % 10;
            long fact = 1;
            for (int m = 2; m <= digit; m++) fact *= m;
            sum += fact;
            rest = rest / 10;
        }
        return sum == n ? "Yes" : "No";
    }
}
