import sys
from PIL import Image
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);f=sys.argv[4:]
im=[Image.open(x).convert('RGB') for x in f];h=int(im[0].height*w/im[0].width);r=-(-len(f)//cols)
s=Image.new('RGB',(cols*w,r*h))
for i,x in enumerate(im): s.paste(x.resize((w,h),Image.LANCZOS),(i%cols*w,i//cols*h))
s.save(out)
