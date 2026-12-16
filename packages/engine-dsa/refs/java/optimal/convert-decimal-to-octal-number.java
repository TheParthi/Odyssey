class Solution {
    public String solve(int n) {
        if (n == 0) return "0";
        StringBuilder d = new StringBuilder();
        for (int x = n; x > 0; x /= 8) d.append(x % 8);
        return d.reverse().toString();
    }
}
