import java.util.*;

class Solution {
    public String solve(int n, int k) {
        long left = k;
        int first = n - 2;
        while (left > n - 1 - first) { left -= n - 1 - first; first--; }
        int second = (int) (n - left);
        char[] chars = new char[n];
        Arrays.fill(chars, 'a');
        chars[first] = 'b';
        chars[second] = 'b';
        return new String(chars);
    }
}
