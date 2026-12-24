#import <UIKit/UIKit.h>
#import <AVFoundation/AVFoundation.h>
#import <Photos/Photos.h>

static NSString *const kFramesConfigURL = @"https://raw.githubusercontent.com/luuthetoan5-coder/locket-photobooth/main/frames.json";

#pragma mark - 1. Bộ ghép ảnh Photobooth & Caption (1080x1080)

static UIImage *LPBCompositePhotobooth(NSArray<UIImage *> *photos,
                                       UIImage *frameOverlay,
                                       NSArray<NSDictionary *> *slots,
                                       NSString *captionText,
                                       UIColor *captionBgColor) {
    CGSize canvasSize = CGSizeMake(1080, 1080);
    UIGraphicsImageRenderer *renderer = [[UIGraphicsImageRenderer alloc] initWithSize:canvasSize];

    return [renderer imageWithActions:^(UIGraphicsImageRendererContext *ctx) {
        [[UIColor whiteColor] setFill];
        [ctx fillRect:CGRectMake(0, 0, canvasSize.width, canvasSize.height)];

        for (NSUInteger i = 0; i < slots.count; i++) {
            if (photos.count == 0) break;
            UIImage *img = photos[i % photos.count];
            NSDictionary *slot = slots[i];
            CGRect dest = CGRectMake([slot[@"x"] floatValue] * canvasSize.width,
                                     [slot[@"y"] floatValue] * canvasSize.height,
                                     [slot[@"w"] floatValue] * canvasSize.width,
                                     [slot[@"h"] floatValue] * canvasSize.height);

            CGContextSaveGState(ctx.CGContext);
            UIBezierPath *clipPath = [UIBezierPath bezierPathWithRoundedRect:dest cornerRadius:22];
            [clipPath addClip];

            CGFloat imgRatio = img.size.width / MAX(img.size.height, 1.0);
            CGFloat boxRatio = dest.size.width / MAX(dest.size.height, 1.0);
            CGRect drawRect = dest;

            if (imgRatio > boxRatio) {
                CGFloat scaledW = dest.size.height * imgRatio;
                drawRect = CGRectMake(dest.origin.x - (scaledW - dest.size.width) / 2.0,
                                      dest.origin.y, scaledW, dest.size.height);
            } else {
                CGFloat scaledH = dest.size.width / imgRatio;
                drawRect = CGRectMake(dest.origin.x,
                                      dest.origin.y - (scaledH - dest.size.height) / 2.0,
                                      dest.size.width, scaledH);
            }
            [img drawInRect:drawRect];
            CGContextRestoreGState(ctx.CGContext);
        }

        if (frameOverlay) {
            [frameOverlay drawInRect:CGRectMake(0, 0, canvasSize.width, canvasSize.height)];
        }

        NSString *trimmed = [captionText stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]];
        if (trimmed.length > 0) {
            UIFont *font = [UIFont boldSystemFontOfSize:38];
            NSMutableParagraphStyle *style = [[NSMutableParagraphStyle alloc] init];
            style.alignment = NSTextAlignmentCenter;
            style.lineBreakMode = NSLineBreakByTruncatingTail;

            NSDictionary *attrs = @{
                NSFontAttributeName: font,
                NSForegroundColorAttributeName: [UIColor whiteColor],
                NSParagraphStyleAttributeName: style
            };

            CGSize textSize = [trimmed sizeWithAttributes:attrs];
            CGFloat pillW = MIN(canvasSize.width - 96, textSize.width + 76);
            CGFloat pillH = 82;
            CGRect pillRect = CGRectMake((canvasSize.width - pillW) / 2.0,
                                         canvasSize.height - pillH - 60,
                                         pillW, pillH);

            UIBezierPath *pill = [UIBezierPath bezierPathWithRoundedRect:pillRect cornerRadius:pillH / 2.0];
            [(captionBgColor ?: [UIColor colorWithWhite:0.08 alpha:0.82]) setFill];
            [pill fill];

            CGRect textRect = CGRectMake(pillRect.origin.x + 24,
                                         pillRect.origin.y + (pillH - textSize.height) / 2.0,
                                         pillW - 48, textSize.height);
            [trimmed drawInRect:textRect withAttributes:attrs];
        }
    }];
}

#pragma mark - 2. Màn hình chụp Photobooth & tùy chỉnh Caption

@interface LPBCaptureStudioVC : UIViewController <AVCapturePhotoCaptureDelegate, UITextFieldDelegate>
@property (nonatomic, strong) NSDictionary *frameItem;
@property (nonatomic, strong) UIImage *frameImage;
@property (nonatomic, strong) AVCaptureSession *session;
@property (nonatomic, strong) AVCapturePhotoOutput *photoOutput;
@property (nonatomic, strong) AVCaptureVideoPreviewLayer *previewLayer;
@property (nonatomic, assign) AVCaptureDevicePosition cameraPosition;
@property (nonatomic, strong) NSMutableArray<UIImage *> *capturedPhotos;
@property (nonatomic, strong) UILabel *progressLabel;
@property (nonatomic, strong) UITextField *captionField;
@property (nonatomic, strong) UIImageView *resultPreview;
@property (nonatomic, strong) UIButton *shootBtn;
@property (nonatomic, strong) UIButton *saveBtn;
@property (nonatomic, strong) UIColor *selectedCaptionColor;
@end

@implementation LPBCaptureStudioVC

- (void)viewDidLoad {
    [super viewDidLoad];
    self.view.backgroundColor = [UIColor colorWithRed:0.07 green:0.07 blue:0.08 alpha:1.0];
    self.capturedPhotos = [NSMutableArray array];
    self.cameraPosition = AVCaptureDevicePositionFront;
    self.selectedCaptionColor = [UIColor colorWithWhite:0.08 alpha:0.82];

    CGFloat w = self.view.bounds.size.width;
    CGFloat topY = 54;
    CGFloat boxSize = w - 32;

    // Nút đóng
    UIButton *closeBtn = [UIButton buttonWithType:UIButtonTypeSystem];
    closeBtn.frame = CGRectMake(16, topY, 38, 38);
    closeBtn.backgroundColor = [UIColor colorWithWhite:0.2 alpha:1.0];
    closeBtn.layer.cornerRadius = 19;
    [closeBtn setTitle:@"✕" forState:UIControlStateNormal];
    [closeBtn setTitleColor:[UIColor whiteColor] forState:UIControlStateNormal];
    closeBtn.titleLabel.font = [UIFont boldSystemFontOfSize:16];
    [closeBtn addTarget:self action:@selector(closeStudio) forControlEvents:UIControlEventTouchUpInside];
    [self.view addSubview:closeBtn];

    // Nút đảo camera
    UIButton *flipBtn = [UIButton buttonWithType:UIButtonTypeSystem];
    flipBtn.frame = CGRectMake(w - 54, topY, 38, 38);
    flipBtn.backgroundColor = [UIColor colorWithWhite:0.2 alpha:1.0];
    flipBtn.layer.cornerRadius = 19;
    [flipBtn setTitle:@"🔄" forState:UIControlStateNormal];
    [flipBtn addTarget:self action:@selector(flipCamera) forControlEvents:UIControlEventTouchUpInside];
    [self.view addSubview:flipBtn];

    // Tiêu đề tiến độ chụp
    self.progressLabel = [[UILabel alloc] initWithFrame:CGRectMake(62, topY, w - 124, 38)];
    self.progressLabel.textColor = [UIColor whiteColor];
    self.progressLabel.font = [UIFont boldSystemFontOfSize:16];
    self.progressLabel.textAlignment = NSTextAlignmentCenter;
    NSArray *slots = self.frameItem[@"slots"];
    self.progressLabel.text = [NSString stringWithFormat:@"%@ (0/%lu)", self.frameItem[@"name"], (unsigned long)slots.count];
    [self.view addSubview:self.progressLabel];

    // Khung camera vuông
    UIView *cameraBox = [[UIView alloc] initWithFrame:CGRectMake(16, topY + 52, boxSize, boxSize)];
    cameraBox.layer.cornerRadius = 28;
    cameraBox.clipsToBounds = YES;
    cameraBox.backgroundColor = [UIColor blackColor];
    [self.view addSubview:cameraBox];

    [self setupCameraInView:cameraBox];

    self.resultPreview = [[UIImageView alloc] initWithFrame:cameraBox.bounds];
    self.resultPreview.contentMode = UIViewContentModeScaleAspectFill;
    self.resultPreview.hidden = YES;
    [cameraBox addSubview:self.resultPreview];

    // Ô nhập Caption
    CGFloat captionY = CGRectGetMaxY(cameraBox) + 16;
    self.captionField = [[UITextField alloc] initWithFrame:CGRectMake(16, captionY, boxSize, 46)];
    self.captionField.backgroundColor = [UIColor colorWithWhite:0.16 alpha:1.0];
    self.captionField.textColor = [UIColor whiteColor];
    self.captionField.layer.cornerRadius = 14;
    self.captionField.delegate = self;
    self.captionField.returnKeyType = UIReturnKeyDone;
    self.captionField.leftView = [[UIView alloc] initWithFrame:CGRectMake(0, 0, 14, 46)];
    self.captionField.leftViewMode = UITextFieldViewModeAlways;
    self.captionField.attributedPlaceholder = [[NSAttributedString alloc]
        initWithString:@"Nhập caption tùy chỉnh..."
            attributes:@{NSForegroundColorAttributeName: [UIColor lightGrayColor]}];
    [self.captionField addTarget:self action:@selector(refreshPreview) forControlEvents:UIControlEventEditingChanged];
    [self.view addSubview:self.captionField];

    // Hàng chọn màu nền Caption
    NSArray<UIColor *> *colors = @[
        [UIColor colorWithWhite:0.08 alpha:0.85],
        [UIColor colorWithRed:1.0 green:0.45 blue:0.56 alpha:0.95],
        [UIColor colorWithRed:0.15 green:0.60 blue:0.82 alpha:0.95],
        [UIColor colorWithRed:0.56 green:0.18 blue:0.89 alpha:0.95],
        [UIColor colorWithRed:0.96 green:0.68 blue:0.10 alpha:0.95]
    ];
    CGFloat colorY = CGRectGetMaxY(self.captionField) + 12;
    for (NSUInteger i = 0; i < colors.count; i++) {
        UIButton *dot = [UIButton buttonWithType:UIButtonTypeCustom];
        dot.frame = CGRectMake(16 + i * 44, colorY, 32, 32);
        dot.backgroundColor = colors[i];
        dot.layer.cornerRadius = 16;
        dot.layer.borderWidth = 2;
        dot.layer.borderColor = [UIColor colorWithWhite:1.0 alpha:0.4].CGColor;
        dot.tag = i;
        [dot addTarget:self action:@selector(pickCaptionColor:) forControlEvents:UIControlEventTouchUpInside];
        [self.view addSubview:dot];
    }

    // Nút Chụp & Nút Lưu
    CGFloat btnY = colorY + 46;
    self.shootBtn = [UIButton buttonWithType:UIButtonTypeSystem];
    self.shootBtn.frame = CGRectMake(16, btnY, (boxSize - 12) / 2.0, 50);
    self.shootBtn.backgroundColor = [UIColor colorWithRed:1.0 green:0.78 blue:0.0 alpha:1.0];
    [self.shootBtn setTitle:@"Chụp tấm tiếp" forState:UIControlStateNormal];
    [self.shootBtn setTitleColor:[UIColor blackColor] forState:UIControlStateNormal];
    self.shootBtn.titleLabel.font = [UIFont boldSystemFontOfSize:15];
    self.shootBtn.layer.cornerRadius = 25;
    [self.shootBtn addTarget:self action:@selector(captureShot) forControlEvents:UIControlEventTouchUpInside];
    [self.view addSubview:self.shootBtn];

    self.saveBtn = [UIButton buttonWithType:UIButtonTypeSystem];
    self.saveBtn.frame = CGRectMake(CGRectGetMaxX(self.shootBtn.frame) + 12, btnY, (boxSize - 12) / 2.0, 50);
    self.saveBtn.backgroundColor = [UIColor colorWithRed:0.18 green:0.82 blue:0.35 alpha:1.0];
    [self.saveBtn setTitle:@"Lưu vào ảnh" forState:UIControlStateNormal];
    [self.saveBtn setTitleColor:[UIColor blackColor] forState:UIControlStateNormal];
    self.saveBtn.titleLabel.font = [UIFont boldSystemFontOfSize:15];
    self.saveBtn.layer.cornerRadius = 25;
    self.saveBtn.enabled = NO;
    self.saveBtn.alpha = 0.45;
    [self.saveBtn addTarget:self action:@selector(saveFinalImage) forControlEvents:UIControlEventTouchUpInside];
    [self.view addSubview:self.saveBtn];
}

- (void)viewWillDisappear:(BOOL)animated {
    [super viewWillDisappear:animated];
    if (self.session.isRunning) {
        dispatch_async(dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_DEFAULT, 0), ^{
            [self.session stopRunning];
        });
    }
}

- (BOOL)textFieldShouldReturn:(UITextField *)textField {
    [textField resignFirstResponder];
    return YES;
}

- (void)pickCaptionColor:(UIButton *)sender {
    self.selectedCaptionColor = sender.backgroundColor;
    [self refreshPreview];
}

- (void)setupCameraInView:(UIView *)container {
    self.session = [[AVCaptureSession alloc] init];
    self.session.sessionPreset = AVCaptureSessionPresetPhoto;
    [self configureCameraInputForPosition:self.cameraPosition];

    self.photoOutput = [[AVCapturePhotoOutput alloc] init];
    if ([self.session canAddOutput:self.photoOutput]) {
        [self.session addOutput:self.photoOutput];
    }

    self.previewLayer = [AVCaptureVideoPreviewLayer layerWithSession:self.session];
    self.previewLayer.frame = container.bounds;
    self.previewLayer.videoGravity = AVLayerVideoGravityResizeAspectFill;
    [container.layer addSublayer:self.previewLayer];

    dispatch_async(dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_DEFAULT, 0), ^{
        [self.session startRunning];
    });
}

- (void)configureCameraInputForPosition:(AVCaptureDevicePosition)pos {
    [self.session beginConfiguration];
    for (AVCaptureInput *oldInput in self.session.inputs) {
        [self.session removeInput:oldInput];
    }
    AVCaptureDevice *device = [AVCaptureDevice defaultDeviceWithDeviceType:AVCaptureDeviceTypeBuiltInWideAngleCamera
                                                                 mediaType:AVMediaTypeVideo
                                                                  position:pos];
    AVCaptureDeviceInput *input = [AVCaptureDeviceInput deviceInputWithDevice:device error:nil];
    if (input && [self.session canAddInput:input]) {
        [self.session addInput:input];
    }
    [self.session commitConfiguration];
}

- (void)flipCamera {
    self.cameraPosition = (self.cameraPosition == AVCaptureDevicePositionFront)
                          ? AVCaptureDevicePositionBack
                          : AVCaptureDevicePositionFront;
    [self configureCameraInputForPosition:self.cameraPosition];
}

- (void)captureShot {
    AVCapturePhotoSettings *settings = [AVCapturePhotoSettings photoSettings];
    [self.photoOutput capturePhotoWithSettings:settings delegate:self];
}

- (void)captureOutput:(AVCapturePhotoOutput *)output didFinishProcessingPhoto:(AVCapturePhoto *)photo error:(NSError *)error {
    NSData *data = [photo fileDataRepresentation];
    UIImage *img = [UIImage imageWithData:data];
    if (!img) return;

    [self.capturedPhotos addObject:img];
    NSArray *slots = self.frameItem[@"slots"];
    self.progressLabel.text = [NSString stringWithFormat:@"%@ (%lu/%lu)",
                               self.frameItem[@"name"],
                               (unsigned long)self.capturedPhotos.count,
                               (unsigned long)slots.count];

    if (self.capturedPhotos.count >= slots.count) {
        [self refreshPreview];
        self.resultPreview.hidden = NO;
        self.saveBtn.enabled = YES;
        self.saveBtn.alpha = 1.0;
        [self.shootBtn setTitle:@"Chụp lại" forState:UIControlStateNormal];
        [self.shootBtn removeTarget:nil action:NULL forControlEvents:UIControlEventAllEvents];
        [self.shootBtn addTarget:self action:@selector(resetShots) forControlEvents:UIControlEventTouchUpInside];
    }
}

- (void)resetShots {
    [self.capturedPhotos removeAllObjects];
    self.resultPreview.hidden = YES;
    self.saveBtn.enabled = NO;
    self.saveBtn.alpha = 0.45;
    NSArray *slots = self.frameItem[@"slots"];
    self.progressLabel.text = [NSString stringWithFormat:@"%@ (0/%lu)", self.frameItem[@"name"], (unsigned long)slots.count];
    [self.shootBtn setTitle:@"Chụp tấm tiếp" forState:UIControlStateNormal];
    [self.shootBtn removeTarget:nil action:NULL forControlEvents:UIControlEventAllEvents];
    [self.shootBtn addTarget:self action:@selector(captureShot) forControlEvents:UIControlEventTouchUpInside];
}

- (void)refreshPreview {
    if (self.capturedPhotos.count == 0) return;
    self.resultPreview.image = LPBCompositePhotobooth(self.capturedPhotos,
                                                      self.frameImage,
                                                      self.frameItem[@"slots"],
                                                      self.captionField.text,
                                                      self.selectedCaptionColor);
}

- (void)saveFinalImage {
    if (!self.resultPreview.image) return;
    UIImageWriteToSavedPhotosAlbum(self.resultPreview.image, nil, nil, nil);

    UIAlertController *alert = [UIAlertController alertControllerWithTitle:@"Thành công"
                                                                   message:@"Ảnh Photobooth đã được lưu vào Thư viện ảnh."
                                                            preferredStyle:UIAlertControllerStyleAlert];
    [alert addAction:[UIAlertAction actionWithTitle:@"OK" style:UIAlertActionStyleDefault handler:^(UIAlertAction *a) {
        [self dismissViewControllerAnimated:YES completion:nil];
    }]];
    [self presentViewController:alert animated:YES completion:nil];
}

- (void)closeStudio {
    [self dismissViewControllerAnimated:YES completion:nil];
}

@end

#pragma mark - 3. Bảng Bottom Sheet chọn danh mục khung Photobooth

@interface LPBFrameSheetVC : UIViewController <UIImagePickerControllerDelegate, UINavigationControllerDelegate>
@property (nonatomic, strong) NSArray<NSDictionary *> *categories;
@property (nonatomic, strong) UIScrollView *scrollView;
@end

@implementation LPBFrameSheetVC

- (void)viewDidLoad {
    [super viewDidLoad];
    self.view.backgroundColor = [UIColor colorWithRed:0.11 green:0.11 blue:0.12 alpha:0.98];

    CGFloat w = self.view.bounds.size.width;
    CGFloat h = self.view.bounds.size.height;

    UIView *grabber = [[UIView alloc] initWithFrame:CGRectMake((w - 42) / 2.0, 10, 42, 5)];
    grabber.backgroundColor = [UIColor colorWithWhite:0.5 alpha:0.7];
    grabber.layer.cornerRadius = 2.5;
    [self.view addSubview:grabber];

    self.scrollView = [[UIScrollView alloc] initWithFrame:CGRectMake(0, 26, w, h - 110)];
    self.scrollView.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight;
    [self.view addSubview:self.scrollView];

    UIButton *createBtn = [UIButton buttonWithType:UIButtonTypeSystem];
    createBtn.frame = CGRectMake((w - 210) / 2.0, h - 94, 210, 52);
    createBtn.autoresizingMask = UIViewAutoresizingFlexibleTopMargin | UIViewAutoresizingFlexibleLeftMargin | UIViewAutoresizingFlexibleRightMargin;
    createBtn.backgroundColor = [UIColor colorWithRed:1.0 green:0.77 blue:0.0 alpha:1.0];
    [createBtn setTitle:@"✨ Tạo diện mạo" forState:UIControlStateNormal];
    [createBtn setTitleColor:[UIColor blackColor] forState:UIControlStateNormal];
    createBtn.titleLabel.font = [UIFont boldSystemFontOfSize:17];
    createBtn.layer.cornerRadius = 26;
    [createBtn addTarget:self action:@selector(openCustomFramePicker) forControlEvents:UIControlEventTouchUpInside];
    [self.view addSubview:createBtn];

    [self loadFramesConfig];
}

- (NSArray<NSDictionary *> *)fallbackCategories {
    return @[
        @{
            @"category": @"Khung Cơ Bản",
            @"items": @[
                @{
                    @"name": @"Lưới 4 Ô",
                    @"frame_url": @"",
                    @"slots": @[
                        @{ @"x": @0.05, @"y": @0.05, @"w": @0.43, @"h": @0.43 },
                        @{ @"x": @0.52, @"y": @0.05, @"w": @0.43, @"h": @0.43 },
                        @{ @"x": @0.05, @"y": @0.52, @"w": @0.43, @"h": @0.43 },
                        @{ @"x": @0.52, @"y": @0.52, @"w": @0.43, @"h": @0.43 }
                    ]
                },
                @{
                    @"name": @"Ghép Đôi",
                    @"frame_url": @"",
                    @"slots": @[
                        @{ @"x": @0.05, @"y": @0.16, @"w": @0.43, @"h": @0.68 },
                        @{ @"x": @0.52, @"y": @0.16, @"w": @0.43, @"h": @0.68 }
                    ]
                }
            ]
        }
    ];
}

- (void)loadFramesConfig {
    NSURL *url = [NSURL URLWithString:kFramesConfigURL];
    [[[NSURLSession sharedSession] dataTaskWithURL:url completionHandler:^(NSData *data, NSURLResponse *res, NSError *err) {
        NSArray *json = nil;
        if (data) {
            id parsed = [NSJSONSerialization JSONObjectWithData:data options:0 error:nil];
            if ([parsed isKindOfClass:[NSArray class]] && [(NSArray *)parsed count] > 0) {
                json = parsed;
            }
        }
        self.categories = json ?: [self fallbackCategories];
        dispatch_async(dispatch_get_main_queue(), ^{
            [self buildCategoryUI];
        });
    }] resume];
}

- (void)buildCategoryUI {
    for (UIView *v in self.scrollView.subviews) [v removeFromSuperview];

    CGFloat y = 12;
    CGFloat width = self.view.bounds.size.width;

    for (NSUInteger s = 0; s < self.categories.count; s++) {
        NSDictionary *cat = self.categories[s];
        UILabel *header = [[UILabel alloc] initWithFrame:CGRectMake(16, y, width - 32, 28)];
        header.text = cat[@"category"];
        header.textColor = [UIColor whiteColor];
        header.font = [UIFont boldSystemFontOfSize:20];
        [self.scrollView addSubview:header];
        y += 36;

        UIScrollView *row = [[UIScrollView alloc] initWithFrame:CGRectMake(0, y, width, 128)];
        row.showsHorizontalScrollIndicator = NO;
        NSArray *items = cat[@"items"];
        CGFloat x = 16;

        for (NSUInteger i = 0; i < items.count; i++) {
            NSDictionary *item = items[i];
            UIButton *card = [UIButton buttonWithType:UIButtonTypeCustom];
            card.frame = CGRectMake(x, 0, 84, 84);
            card.backgroundColor = [UIColor colorWithWhite:0.18 alpha:1.0];
            card.layer.cornerRadius = 14;
            card.clipsToBounds = YES;
            card.tag = (s << 16) | i;
            [card addTarget:self action:@selector(didSelectFrame:) forControlEvents:UIControlEventTouchUpInside];
            [row addSubview:card];

            NSString *urlStr = item[@"frame_url"];
            if (urlStr.length > 0) {
                NSURL *imgURL = [NSURL URLWithString:urlStr];
                [[[NSURLSession sharedSession] dataTaskWithURL:imgURL completionHandler:^(NSData *d, NSURLResponse *r, NSError *e) {
                    UIImage *thumb = [UIImage imageWithData:d];
                    if (thumb) {
                        dispatch_async(dispatch_get_main_queue(), ^{
                            [card setImage:thumb forState:UIControlStateNormal];
                        });
                    }
                }] resume];
            } else {
                [card setTitle:@"🎞️" forState:UIControlStateNormal];
                card.titleLabel.font = [UIFont systemFontOfSize:30];
            }

            UILabel *lbl = [[UILabel alloc] initWithFrame:CGRectMake(x - 4, 88, 92, 36)];
            lbl.text = item[@"name"];
            lbl.textColor = [UIColor colorWithWhite:0.9 alpha:1.0];
            lbl.font = [UIFont systemFontOfSize:12 weight:UIFontWeightMedium];
            lbl.textAlignment = NSTextAlignmentCenter;
            lbl.numberOfLines = 2;
            [row addSubview:lbl];

            x += 98;
        }
        row.contentSize = CGSizeMake(x + 16, 128);
        [self.scrollView addSubview:row];
        y += 140;
    }
    self.scrollView.contentSize = CGSizeMake(width, y + 60);
}

- (void)didSelectFrame:(UIButton *)sender {
    NSUInteger s = sender.tag >> 16;
    NSUInteger i = sender.tag & 0xFFFF;
    NSDictionary *item = self.categories[s][@"items"][i];

    LPBCaptureStudioVC *studio = [[LPBCaptureStudioVC alloc] init];
    studio.frameItem = item;
    studio.frameImage = [sender imageForState:UIControlStateNormal];
    studio.modalPresentationStyle = UIModalPresentationFullScreen;
    [self presentViewController:studio animated:YES completion:nil];
}

- (void)openCustomFramePicker {
    UIImagePickerController *picker = [[UIImagePickerController alloc] init];
    picker.delegate = self;
    picker.sourceType = UIImagePickerControllerSourceTypePhotoLibrary;
    [self presentViewController:picker animated:YES completion:nil];
}

- (void)imagePickerController:(UIImagePickerController *)picker didFinishPickingMediaWithInfo:(NSDictionary<UIImagePickerControllerInfoKey, id> *)info {
    UIImage *customPng = info[UIImagePickerControllerOriginalImage];
    [picker dismissViewControllerAnimated:YES completion:^{
        LPBCaptureStudioVC *studio = [[LPBCaptureStudioVC alloc] init];
        studio.frameImage = customPng;
        studio.frameItem = @{
            @"name": @"Khung tự tạo",
            @"slots": @[
                @{ @"x": @0.07, @"y": @0.07, @"w": @0.41, @"h": @0.41 },
                @{ @"x": @0.52, @"y": @0.07, @"w": @0.41, @"h": @0.41 },
                @{ @"x": @0.07, @"y": @0.52, @"w": @0.41, @"h": @0.41 },
                @{ @"x": @0.52, @"y": @0.52, @"w": @0.41, @"h": @0.41 }
            ]
        };
        studio.modalPresentationStyle = UIModalPresentationFullScreen;
        [self presentViewController:studio animated:YES completion:nil];
    }];
}

@end

#pragma mark - 4. Tự động gắn nút nổi 🎞️ lên app Locket khi mở (Không cần Substrate)

@interface LPBTriggerManager : NSObject
@property (nonatomic, strong) UIButton *triggerButton;
+ (instancetype)shared;
- (void)attachButtonIfNeeded;
@end

@implementation LPBTriggerManager

+ (instancetype)shared {
    static LPBTriggerManager *instance = nil;
    static dispatch_once_t onceToken;
    dispatch_once(&onceToken, ^{
        instance = [[LPBTriggerManager alloc] init];
    });
    return instance;
}

- (UIWindow *)activeKeyWindow {
    for (UIScene *scene in UIApplication.sharedApplication.connectedScenes) {
        if (scene.activationState == UISceneActivationStateForegroundActive &&
            [scene isKindOfClass:[UIWindowScene class]]) {
            for (UIWindow *window in ((UIWindowScene *)scene).windows) {
                if (window.isKeyWindow) return window;
            }
        }
    }
    return nil;
}

- (void)attachButtonIfNeeded {
    UIWindow *window = [self activeKeyWindow];
    if (!window) return;

    if (!self.triggerButton) {
        UIButton *btn = [UIButton buttonWithType:UIButtonTypeSystem];
        btn.frame = CGRectMake(window.bounds.size.width - 62, 118, 46, 46);
        btn.backgroundColor = [UIColor colorWithWhite:0.12 alpha:0.85];
        btn.layer.cornerRadius = 23;
        btn.layer.borderWidth = 1.5;
        btn.layer.borderColor = [UIColor colorWithRed:1.0 green:0.78 blue:0.0 alpha:1.0].CGColor;
        [btn setTitle:@"🎞️" forState:UIControlStateNormal];
        btn.titleLabel.font = [UIFont systemFontOfSize:22];
        [btn addTarget:self action:@selector(openSheet) forControlEvents:UIControlEventTouchUpInside];
        self.triggerButton = btn;
    }

    if (self.triggerButton.superview != window) {
        [window addSubview:self.triggerButton];
    }
    [window bringSubviewToFront:self.triggerButton];
}

- (void)openSheet {
    UIWindow *window = [self activeKeyWindow];
    UIViewController *topVC = window.rootViewController;
    while (topVC.presentedViewController) {
        topVC = topVC.presentedViewController;
    }
    if (!topVC) return;

    LPBFrameSheetVC *sheet = [[LPBFrameSheetVC alloc] init];
    if (@available(iOS 15.0, *)) {
        sheet.modalPresentationStyle = UIModalPresentationPageSheet;
        sheet.sheetPresentationController.detents = @[
            [UISheetPresentationControllerDetent mediumDetent],
            [UISheetPresentationControllerDetent largeDetent]
        ];
    }
    [topVC presentViewController:sheet animated:YES completion:nil];
}

@end

__attribute__((constructor))
static void LPBInit(void) {
    [[NSNotificationCenter defaultCenter] addObserverForName:UIApplicationDidBecomeActiveNotification
                                                      object:nil
                                                       queue:[NSOperationQueue mainQueue]
                                                  usingBlock:^(NSNotification *note) {
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(1.0 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
            [[LPBTriggerManager shared] attachButtonIfNeeded];
        });
    }];
}
