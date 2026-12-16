class Solution {
    public String solve(int n) {
        if (n == 0) return "0";
        StringBuilder bits = new StringBuilder();
        for (int x = n; x > 0; x /= 2) bits.append(x % 2);
        return bits.reverse().toString();
    }
}
