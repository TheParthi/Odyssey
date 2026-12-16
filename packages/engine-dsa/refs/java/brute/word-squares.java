import java.util.*;

class Solution {
    List<String[]> res = new ArrayList<>();
    String[] sorted;
    String[] square;
    int L;
    void place(int len) {
        if (len == L) {
            for (int i = 0; i < L; i++)
                for (int j = i + 1; j < L; j++)
                    if (square[i].charAt(j) != square[j].charAt(i)) return;
            res.add(square.clone());
            return;
        }
        for (String w : sorted) {
            square[len] = w;
            place(len + 1);
        }
    }
    public String[][] solve(String[] words) {
        sorted = words.clone();
        Arrays.sort(sorted);
        L = sorted[0].length();
        square = new String[L];
        place(0);
        return res.toArray(new String[0][]);
    }
}
