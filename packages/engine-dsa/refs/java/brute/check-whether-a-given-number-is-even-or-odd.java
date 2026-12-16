class Solution {
    public String solve(int n) {
        int rest = n % 2;
        if (rest == 0) return "even";
        return "odd";
    }
}
