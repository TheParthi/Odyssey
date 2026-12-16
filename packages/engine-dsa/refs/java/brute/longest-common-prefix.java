import java.util.*;

class Solution {
    public String solve(String[] words) {
        String[] sorted = words.clone();
        Arrays.sort(sorted);
        String first = sorted[0], last = sorted[sorted.length - 1];
        int k = 0;
        while (k < first.length() && k < last.length() && first.charAt(k) == last.charAt(k)) k++;
        return first.substring(0, k);
    }
}
