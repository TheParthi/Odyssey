import java.util.*;

class Solution {
    @SuppressWarnings("unchecked")
    public Object solve(Object tokens) {
        Double bestNum = null;
        String bestWord = null;
        for (Object t : (List<Object>) tokens) {
            if (t instanceof String) {
                String s = (String) t;
                if (bestWord == null || s.length() > bestWord.length()) bestWord = s;
            } else if (t instanceof Number) {
                double v = ((Number) t).doubleValue();
                if (bestNum == null || v > bestNum) bestNum = v;
            }
        }
        String n = bestNum == null ? "none" : String.valueOf((long) (double) bestNum);
        String w = bestWord == null ? "none" : bestWord;
        return "largest number: " + n + "; longest word: " + w;
    }
}
