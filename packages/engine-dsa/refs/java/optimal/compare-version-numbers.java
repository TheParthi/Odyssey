class Solution {
    public int solve(String version1, String version2) {
        int i = 0, j = 0, n1 = version1.length(), n2 = version2.length();
        while (i < n1 || j < n2) {
            long x = 0, y = 0;
            while (i < n1 && version1.charAt(i) != '.') x = x * 10 + (version1.charAt(i++) - '0');
            while (j < n2 && version2.charAt(j) != '.') y = y * 10 + (version2.charAt(j++) - '0');
            if (x != y) return x < y ? -1 : 1;
            i++;
            j++;
        }
        return 0;
    }
}
