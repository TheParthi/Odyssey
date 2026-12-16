class Solution {
    public String solve(int a, int b, int c, int d) {
        int num = a * d + c * b;
        int den = b * d;
        int g = Math.min(num, den);
        while (num % g != 0 || den % g != 0) g--;
        return (num / g) + "/" + (den / g);
    }
}
