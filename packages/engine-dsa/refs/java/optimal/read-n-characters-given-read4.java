import java.util.*;

class Reader4 {
    private final String file;
    private int pos = 0;
    Reader4(String file) { this.file = file; }
    int read4(char[] buf4) {
        int count = 0;
        while (count < 4 && pos < file.length()) buf4[count++] = file.charAt(pos++);
        return count;
    }
}

class Solution {
    public Result solve(String file, int n) {
        Reader4 reader = new Reader4(file);
        StringBuilder buf = new StringBuilder();
        char[] buf4 = new char[4];
        int total = 0;
        while (total < n) {
            int count = reader.read4(buf4);
            int take = Math.min(count, n - total);
            for (int i = 0; i < take; i++) { buf.append(buf4[i]); total++; }
            if (count < 4) break;
        }
        return new Result(total, buf.toString());
    }
}
