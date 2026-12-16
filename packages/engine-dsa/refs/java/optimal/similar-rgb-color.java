class Solution {
    public String solve(String color) {
        String hex = "0123456789abcdef";
        StringBuilder out = new StringBuilder("#");
        for (int p = 1; p < 7; p += 2) {
            int value = Integer.parseInt(color.substring(p, p + 2), 16);
            int d = (int) Math.round(value / 17.0);
            out.append(hex.charAt(d)).append(hex.charAt(d));
        }
        return out.toString();
    }
}
