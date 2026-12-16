import java.util.*;
class Solution {
    public String solve(String s, int k) {
        String[] words = s.split(" ", -1);
        long rest = k;
        for (int w = 0; w < words.length; w++) {
            long len = words[w].length();
            long size = len * (len + 1) / 2;
            if (rest < size) {
                int j = 0;
                while ((long) (j + 1) * (j + 2) / 2 <= rest) j++;
                return String.valueOf(words[w].charAt(j));
            }
            rest -= size;
            if (rest == 0) return " ";
            rest--;
        }
        return "";
    }
}
