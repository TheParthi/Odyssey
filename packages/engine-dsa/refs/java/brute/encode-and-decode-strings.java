import java.util.*;

class Solution {
    public String[] solve(String[] strs) {
        Codec codec = new Codec();
        String encoded = codec.encode(strs);
        return codec.decode(encoded);
    }
}

class Codec {
    String encode(String[] list) {
        StringBuilder out = new StringBuilder();
        for (String item : list) {
            for (int i = 0; i < item.length(); i++) {
                out.append(String.format("%03d", (int) item.charAt(i)));
            }
            out.append('|');
        }
        return out.toString();
    }

    String[] decode(String text) {
        List<String> parts = new ArrayList<>();
        String[] pieces = text.split("\\|", -1);
        for (int p = 0; p < pieces.length - 1; p++) {
            String piece = pieces[p];
            StringBuilder word = new StringBuilder();
            for (int k = 0; k < piece.length(); k += 3) {
                word.append((char) Integer.parseInt(piece.substring(k, k + 3)));
            }
            parts.add(word.toString());
        }
        return parts.toArray(new String[0]);
    }
}
