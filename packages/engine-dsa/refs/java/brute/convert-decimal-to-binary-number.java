class Solution {
    public String solve(int n) {
        int place = 1;
        while (place * 2 <= n) place *= 2;
        int left = n;
        StringBuilder out = new StringBuilder();
        while (place >= 1) {
            if (left >= place) {
                left -= place;
                out.append('1');
            } else {
                out.append('0');
            }
            place = place / 2;
        }
        return out.toString();
    }
}
