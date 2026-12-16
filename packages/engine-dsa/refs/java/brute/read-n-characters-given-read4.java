import java.util.*;

class BruteReader4 {
    private final String file;
    private int pos = 0;
    BruteReader4(String file) { this.file = file; }
    int read4(char[] buf4) {
        int count = 0;
        while (count < 4 && pos < file.length()) buf4[count++] = file.charAt(pos++);
        return count;
    }
}

class Solution {
    public Result solve(String file, int n) {
        BruteReader4 reader = new BruteReader4(file);
        StringBuilder all = new StringBuilder();
        char[] buf4 = new char[4];
        int count = 4;
        while (count == 4) {
            count = reader.read4(buf4);
            for (int i = 0; i < count; i++) all.append(buf4[i]);
        }
        StringBuilder buf = new StringBuilder();
        int total = 0;
        while (total < n && total < all.length()) {
            buf.append(all.charAt(total));
            total++;
        }
        return new Result(total, buf.toString());
    }
}
